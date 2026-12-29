import { MEANINGS_JOIN, WORDBIES } from "@fluency-arcade/core/config/game";
import { en } from "@fluency-arcade/core/i18n/en";
import { withoutClarifier } from "@fluency-arcade/core/lib/matching";
import { expect, type Locator, type Page } from "@playwright/test";

import { answersTo, LANGS, targetFor } from "./fixtures/answers";
import { setChip } from "./fixtures/chips";
import { fastForwardTo, gameOver, hearts } from "./fixtures/duel";
import { test } from "./fixtures/guest";
import { right, seedHistory, WORDS } from "./fixtures/history";
import { expectHydrated } from "./fixtures/hydration";
import { test as signedIn } from "./fixtures/signedIn";
import { escapeRegExp, t } from "./fixtures/text";

/** The hub's ARCADE, to the ARCADE page. */
async function toArcade(page: Page) {
  const arcade = page.getByRole("link", { name: new RegExp(en.nav.arcade) });

  await page.goto("/");
  await expectHydrated(arcade);
  await arcade.click();
  await expect(page).toHaveURL("/arcade");
}

/** The graveyard's Wordbies: walking, just knocked out and just through. */
const scene = (page: Page) =>
  page.getByRole("list", { name: en.wordbies.sceneAria });

/** The Wordbies walking at Stik, in the order they set off. */
const walkers = (page: Page) => scene(page).getByRole("listitem");

/** A walking Wordbie's prompt: its tag's first line, above any letters filled in. */
const promptOf = async (walker: Locator) =>
  (await walker.innerText()).split("\n")[0] ?? "";

/** Text with any of `texts` in it as whole words: "y" isn't found in "university". */
const anyOf = (texts: readonly string[]) =>
  new RegExp(
    `(?<!\\p{L})(?:${texts.map(escapeRegExp).join("|")})(?!\\p{L})`,
    "u",
  );

/**
 * The tag showing an answer to `prompt`: the answer whole, alone or in a list
 * of several ("a / b"), in the language learned. "y" is in "girl (young
 * woman)", another Wordbie's prompt.
 */
const answerTag = (page: Page, prompt: string) =>
  scene(page)
    .locator(`[lang="${LANGS.target}"]`)
    .filter({
      hasText: new RegExp(
        `(^|${MEANINGS_JOIN})(${anyOf(answersTo(prompt)).source})($|${MEANINGS_JOIN}| \\()`,
      ),
    });

/** The game's name is the page's heading, with no plate drawn over the top bar (#1346). */
async function expectNoPlate(page: Page) {
  const heading = page.getByRole("heading", {
    level: 1,
    name: en.wordbies.name,
  });

  await expect(heading).toBeAttached();
  expect((await heading.boundingBox())?.width).toBeLessThanOrEqual(1);
}

/** START from /arcade/wordbies, as a guest. */
async function startRun(page: Page) {
  await page.goto("/arcade/wordbies");
  const start = page.getByRole("button", { name: en.start });

  await expectHydrated(start);
  await start.click();
}

test("ARCADE to Wordbies: a knockout, then game over with what got through and what was knocked out", async ({
  page,
}) => {
  await toArcade(page);
  await page.getByRole("link", { name: new RegExp(en.wordbies.title) }).click();
  await expect(page).toHaveURL("/arcade/wordbies");

  const start = page.getByRole("button", { name: en.start });

  await expectHydrated(start);
  await expectNoPlate(page);
  await start.click();
  await expectNoPlate(page);

  // The countdown, then the first Wordbie sets off with its word.
  const first = walkers(page).first();

  await fastForwardTo(page, first);
  const input = page.getByRole("textbox", { name: en.inputLabel });
  const prompt = await promptOf(first);

  await input.fill(targetFor(prompt));
  await input.press("Enter");
  await expect(page.getByRole("img", { name: `${en.score} 1` })).toBeVisible();
  await expect(input).toHaveValue("");

  // A wrong answer locks the input (LOCKED shows for the stun, in CSS); no heart breaks.
  await input.fill("zzz");
  await input.press("Enter");
  await expect(page.getByText(en.wordbies.locked)).toBeAttached();
  // What was typed stays in the box, struck, while it is locked (round 68).
  await expect(page.locator("s", { hasText: "zzz" })).toBeAttached();
  await expect(hearts(page, WORDBIES.hearts)).toBeVisible();

  // The rest walk all the way to Stik, a heart each, until none are left.
  await fastForwardTo(page, gameOver(page));
  await expect(gameOver(page)).toContainText(
    t("wordbies.gotThrough", { n: WORDBIES.hearts }),
  );
  await expect(gameOver(page)).toContainText(
    t("wordbies.result", { score: "0001", wave: 1 }),
  );

  // KNOCKED OUT is folded under GOT THROUGH until the player opens it.
  const row = gameOver(page)
    .getByRole("group")
    .getByRole("listitem")
    .filter({ hasText: prompt });

  await expect(row).toBeHidden();
  await gameOver(page)
    .getByText(t("wordbies.knockedOut", { n: 1 }))
    .click();
  await expect(row).toBeVisible();
});

test("Wordbies: letters fill in from half the walk, a knockout then scores 0, and one that reaches Stik shows its answer", async ({
  page,
}) => {
  await startRun(page);

  // Halfway along its walk, the first Wordbie's tag fills in its answer, a _ for each letter still hidden.
  const first = walkers(page).first();

  await fastForwardTo(page, first);
  const answer = targetFor(await promptOf(first));

  // Only the letters line is checked: a word spelt the same in both languages
  // (general, general) has its answer in the prompt line too.
  const letters = first.getByText(/_/);

  await fastForwardTo(page, letters);
  await expect(letters).not.toHaveText(answer);

  // Typed with letters showing: knocked out for +0, the score stays put.
  const input = page.getByRole("textbox", { name: en.inputLabel });

  await input.fill(answer);
  await input.press("Enter");
  await expect(scene(page).getByText("+0")).toBeVisible();
  await expect(page.getByRole("img", { name: `${en.score} 0` })).toBeVisible();
  await expect(hearts(page, WORDBIES.hearts)).toBeVisible();

  // The next one reaches Stik: a heart breaks and its answer shows on its tag, then goes.
  const next = walkers(page).first();
  // Its tag shows the round's answer, which may be any word the meaning accepts (a synonym), not only the first.
  const missed = answerTag(page, await promptOf(next));

  // Up to the heart breaking, which comes with the miss tag: fast-forwarding a second at a time to the tag itself can step over its 1.5 s.
  await fastForwardTo(page, hearts(page, WORDBIES.hearts - 1));
  await expect(missed).toBeVisible();
  await page.clock.fastForward(WORDBIES.missTagMs);
  await expect(missed).toBeHidden();
});

test("Wordbies on HARD: no letters ever, so a late knockout scores 1, and one that reaches Stik still shows its answer (#1252)", async ({
  page,
}) => {
  await page.goto("/arcade/wordbies");
  await setChip(page, en.difficulty.label, en.difficulty.names.hard);
  await page.getByRole("button", { name: en.start }).click();

  const first = walkers(page).first();

  await fastForwardTo(page, first);
  const answer = targetFor(await promptOf(first));

  // Past half its walk (NORMAL's pace), where NORMAL's tag fills in letters, it still shows only its word.
  await page.clock.fastForward(WORDBIES.walkMs * WORDBIES.hintFrom + 1000);
  await expect(scene(page).getByText(/_/)).toHaveCount(0);

  const input = page.getByRole("textbox", { name: en.inputLabel });

  await input.fill(answer);
  await input.press("Enter");
  await expect(page.getByRole("img", { name: `${en.score} 1` })).toBeVisible();

  // The next one reaches Stik: a heart breaks and its answer shows on its red tag.
  const next = walkers(page).first();
  const missed = answerTag(page, await promptOf(next));

  await fastForwardTo(page, hearts(page, WORDBIES.hearts - 1));
  await expect(missed).toBeVisible();
});

test("Wordbies: two knockouts in quick succession show the combo", async ({
  page,
}) => {
  await startRun(page);

  // The second Wordbie sets off a spawn gap after the first: both are walking.
  await fastForwardTo(page, walkers(page).nth(1));
  const prompts = [
    await promptOf(walkers(page).first()),
    await promptOf(walkers(page).nth(1)),
  ];
  const input = page.getByRole("textbox", { name: en.inputLabel });

  for (const prompt of prompts) {
    await input.fill(targetFor(prompt));
    await input.press("Enter");
  }

  await expect(page.getByRole("img", { name: `${en.score} 2` })).toBeVisible();
  await expect(
    page.getByRole("img", { name: t("arcade.comboAria", { n: 2 }) }),
  ).toBeVisible();

  // Too slow for the next knockout to carry it on: the combo goes.
  await page.clock.fastForward(WORDBIES.comboMs);
  await expect(
    page.getByRole("img", { name: t("arcade.comboAria", { n: 2 }) }),
  ).toBeHidden();
});

/** Hides or shows the page, as switching tabs does. */
const setHidden = (page: Page, hidden: boolean) =>
  page.evaluate((h) => {
    Object.defineProperty(document, "hidden", {
      configurable: true,
      get: () => h,
    });
    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      get: () => (h ? "hidden" : "visible"),
    });
    document.dispatchEvent(new Event("visibilitychange"));
  }, hidden);

test("Wordbies: a tab hidden during the countdown starts the run paused, and it plays on once the tab is back", async ({
  page,
}) => {
  await startRun(page);
  // Still in the 3, 2, 1.
  await expect(
    page.getByRole("status").filter({ hasText: /^[123]$/ }),
  ).toBeVisible();
  await setHidden(page, true);

  // Thirty seconds hidden, a second at a time: the countdown reaches GO, but nothing sets off and no heart breaks.
  for (let s = 0; s < 30; s++) {
    await page.clock.fastForward(1000);
    await expect(hearts(page, WORDBIES.hearts)).toBeVisible();
  }

  await expect(page.getByText(en.countdownGo)).toBeHidden();
  await expect(walkers(page)).toHaveCount(0);

  // Back on the tab, the first Wordbie sets off and the run plays as usual.
  await setHidden(page, false);
  await fastForwardTo(page, walkers(page).first());
  // Alone: a second one setting off with it would reach Stik with it and break two hearts at once (#802).
  await expect(walkers(page)).toHaveCount(1);
  await expect(hearts(page, WORDBIES.hearts)).toBeVisible();
  await expect(gameOver(page)).toBeHidden();

  // It walks on to Stik, untyped, and breaks one heart.
  await fastForwardTo(page, hearts(page, WORDBIES.hearts - 1));
  await expect(gameOver(page)).toBeHidden();
});

signedIn(
  "Wordbies at EASY deals an account's Wordbook words of any tier, its new words from word level 1",
  async ({ page, signedIn: player }) => {
    // Tier 3, which EASY never dealt before the arcade's words (#1247).
    const book = WORDS.filter((w) => w.tier === 3).slice(0, 40);
    // Shown and answered without a clarifier, as `answersTo` gives them.
    const targets = new Set(book.map((w) => withoutClarifier(w.target)));
    const common = new Set(
      WORDS.filter((w) => w.tier === 1).map((w) => withoutClarifier(w.target)),
    );

    await seedHistory(player.id, [{ daysAgo: 1, rounds: book.map(right) }]);

    // The run's words are taken at GO, so START waits for the Wordbook.
    const wordbook = page.waitForResponse(/\/api\/packs\/[^/]+\/wordbook/);

    await page.goto("/arcade/wordbies");
    await wordbook;
    const start = page.getByRole("button", { name: en.start });

    await expectHydrated(start);
    await start.click();

    // 30 of a set's 40 are Wordbook words, so six Wordbies all new is
    // under one in 4,000; each is a Wordbook word or a tier 1 one. Each is
    // knocked out, so no heart breaks.
    const input = page.getByRole("textbox", { name: en.inputLabel });
    const seen: string[] = [];
    let fromBook = 0;

    for (let n = 1; n <= 6; n++) {
      const walker = (
        seen.length > 0
          ? walkers(page).filter({ hasNotText: anyOf(seen) })
          : walkers(page)
      ).first();

      await fastForwardTo(page, walker);
      const prompt = await promptOf(walker);
      const answers = answersTo(prompt);

      expect(answers.some((a) => targets.has(a) || common.has(a))).toBe(true);
      fromBook += answers.some((a) => targets.has(a)) ? 1 : 0;
      seen.push(prompt);
      await input.fill(targetFor(prompt));
      await input.press("Enter");
      await expect(
        page.getByRole("img", { name: `${en.score} ${String(n)}` }),
      ).toBeVisible();
    }

    expect(fromBook).toBeGreaterThan(0);
  },
);
