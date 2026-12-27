import { PRACTICE_MIN_MISSED } from "@fluency-arcade/core/config/game";
import { en } from "@fluency-arcade/core/i18n/en";
import gaps from "@fluency-arcade/core/packs/es-en/gaps.json";
import { TOPICS } from "@fluency-arcade/core/packs/topics";
import { expect, type Page } from "@playwright/test";

import { fastForwardTo, prompt } from "./fixtures/duel";
import {
  PHRASES,
  right,
  rightGap,
  seedHistory,
  WORDS,
  wrong,
} from "./fixtures/history";
import { expectHydrated } from "./fixtures/hydration";
import { test } from "./fixtures/signedIn";
import {
  openStudy,
  option,
  startStudy,
  stepOnce,
  stepTo,
  studyBoard,
  TO_BASE,
  TO_TARGET,
} from "./fixtures/study";
import { escapeRegExp, t } from "./fixtures/text";
import { openWordbook, practise } from "./fixtures/wordbook";

/**
 * Study mode's options board (#1090): DECK, LEVEL, DIRECTION, SIZE and
 * TYPE pick what START deals. A DUE session flips each card and rates it,
 * an AGAIN card comes back in the session, and the ratings go to word
 * history, so DUE empties (#764). A deck studied as a drill (#786) plays
 * that game's practice duel on its words; as Gap Guard or Sentence
 * building (#882), on its words with a sentence. TROUBLE WORDS and
 * LEARNING (#778) deal the Wordbook's trouble words and LEARNING items,
 * JUST MET and SOLID (#1040) its NEW and SOLID items, LAST GAME the words
 * missed in the account's last game. TOPIC (#1245) narrows every deck to
 * a topic's words. The guest's locked board is in
 * `account-only.spec.ts` and `studyMissed.spec.ts`.
 */

const { deck, direction, size, topic, type } = en.study.board;

/** Flip the card shown with Space, check its answer, and rate it by its number key. */
async function flipAndRate(page: Page, target: string, key: string) {
  await page.keyboard.press("Space");
  await expect(page.getByText(en.study.answer)).toBeVisible();
  await expect(page.getByRole("main")).toContainText(target);
  await expect(
    page.getByRole("group", { name: en.study.rateGroup }).getByRole("button"),
  ).toHaveCount(4);
  await page.keyboard.press(key);
}

const sessionTitle = (page: Page, set: string) =>
  page.getByRole("heading", { name: t("study.sessionTitle", { set }) });

const sessionEnd = (page: Page, set: string) =>
  page.getByRole("region", { name: t("study.end.title", { set }) });

/**
 * Study mode with DIRECTION on English → target, the way Word Strike's
 * seeded misses are due; DECK then opens on DUE when they are.
 */
async function openDue(page: Page) {
  await openStudy(page);
  await stepTo(page, direction, TO_TARGET);
}

test("a DUE session rates each card, brings AGAIN back, and empties the deck", async ({
  page,
  signedIn,
}) => {
  const [first, second] = [WORDS[3], WORDS[4]];

  await seedHistory(signedIn.id, [
    { daysAgo: 1, rounds: [wrong(first), wrong(second)] },
  ]);
  await openDue(page);
  await expect(option(page, deck)).toContainText(en.study.sets.due);
  await startStudy(page, 2).click();

  // The most recently missed comes first; its meaning is on the front.
  await expect(sessionTitle(page, en.study.sets.due)).toBeVisible();
  await expect(
    page.getByRole("button", {
      name: t("study.flipAria", { prompt: second.base[0] }),
    }),
  ).toBeVisible();
  // The card count is heard by its label, not as "1 / 2".
  await expect(
    page.getByRole("img", { name: t("study.countAria", { n: 1, total: 2 }) }),
  ).toBeVisible();
  await flipAndRate(page, second.target, "1");
  await flipAndRate(page, first.target, "3");
  // Fewer than 3 others were left, so the AGAIN card comes back last.
  await flipAndRate(page, second.target, "4");

  const end = sessionEnd(page, en.study.sets.due);

  await expect(end).toContainText(t("study.end.studied", { n: 2 }));
  // Each card counts once, by its first rating.
  await expect(
    end.getByRole("img", {
      name: t("study.end.barAria", { again: 1, hard: 0, good: 1, easy: 0 }),
    }),
  ).toBeVisible();
  await end.getByRole("button", { name: en.study.end.back }).click();

  // DUE is empty now: DECK stays on it, with nothing to study.
  await expect(option(page, deck)).toContainText(en.study.sets.due);
  await expect(page.getByText(en.study.board.nothing)).toBeVisible();
});

// FLIP's row is as tall as the ratings', so the card never moves (#1324).
for (const size of [
  { width: 1280, height: 800 },
  { width: 768, height: 1024 },
]) {
  test(`the card stays put when it flips and when the next one comes at ${String(size.width)}x${String(size.height)}`, async ({
    page,
    signedIn,
  }) => {
    const [first, second] = [WORDS[3], WORDS[4]];
    const front = (word: typeof first) =>
      page.getByRole("button", {
        name: t("study.flipAria", { prompt: word.base[0] }),
      });

    await page.setViewportSize(size);
    await seedHistory(signedIn.id, [
      { daysAgo: 1, rounds: [wrong(first), wrong(second)] },
    ]);
    await openDue(page);
    await startStudy(page, 2).click();

    const top = (await front(second).boundingBox())?.y;

    expect(top).toBeDefined();
    await page.keyboard.press("Space");

    // The back: the card the ANSWER corner sits on.
    const back = page.getByText(en.study.answer).locator("..");

    expect((await back.boundingBox())?.y).toBe(top);
    await page.keyboard.press("3");
    expect((await front(first).boundingBox())?.y).toBe(top);
  });
}

test("a DUE deck studied as Word Strike plays its practice duel, and BACK comes back to study mode", async ({
  page,
  signedIn,
}) => {
  const missed = WORDS.slice(0, PRACTICE_MIN_MISSED);

  await seedHistory(signedIn.id, [
    { daysAgo: 1, rounds: missed.map((w) => wrong(w)) },
  ]);
  await openDue(page);
  await stepTo(page, type, "WORD STRIKE");
  await startStudy(page, missed.length).click();
  await expect(page).toHaveURL("/arcade/word-strike");
  await page.getByRole("button", { name: en.start }).click();
  await expect(page.getByText(en.practice.tag)).toBeVisible();
  // Asked English → target, as the deck was studied.
  await fastForwardTo(page, prompt(page));
  expect(missed.flatMap((w) => w.base)).toContain(
    await prompt(page).innerText(),
  );

  await page
    .getByRole("button", { name: en.nav.backAria, exact: true })
    .click();
  await expect(page).toHaveURL("/study/session");
  // TYPE and DIRECTION are remembered.
  await expect(option(page, type)).toContainText("WORD STRIKE");
  await expect(option(page, direction)).toContainText(TO_TARGET);
  await expect(startStudy(page, missed.length)).toBeVisible();
});

/** `missed` missed four days running: a trouble word; `learnt` right on three days: LEARNING. */
async function seedTroubleAndLearning(
  userId: string,
  missed: (typeof WORDS)[number],
  learnt: typeof WORDS,
) {
  await seedHistory(userId, [
    ...[4, 3, 2, 1].map((daysAgo) => ({ daysAgo, rounds: [wrong(missed)] })),
    ...[3, 2, 1].map((daysAgo) => ({
      daysAgo,
      rounds: learnt.map((w) => right(w)),
    })),
  ]);
}

test("a DUE session with a phrase is kept, so STUDY MORE deals the next cards", async ({
  page,
  signedIn,
}) => {
  const first = [PHRASES[0], WORDS[3]];
  const next = [WORDS[4], WORDS[5]];

  await seedHistory(signedIn.id, [
    { daysAgo: 2, rounds: next.map((w) => wrong(w)) },
    { daysAgo: 1, rounds: first.map((w) => wrong(w)) },
  ]);
  await openDue(page);

  const slider = option(page, size).getByRole("slider");

  await slider.focus();
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowLeft");
  await expect(slider).toHaveAttribute(
    "aria-valuetext",
    t("study.count", { n: 2, total: 4 }),
  );
  await startStudy(page, 2).click();

  /** Flip and rate GOOD the two cards dealt, which are `targets` in any order. */
  async function rateBoth(targets: string[]) {
    for (let i = 0; i < 2; i++) {
      await page.keyboard.press("Space");
      await expect(page.getByText(en.study.answer)).toBeVisible();
      await expect(page.getByRole("main")).toContainText(
        new RegExp(targets.map(escapeRegExp).join("|")),
      );
      await page.keyboard.press("3");
    }
  }

  await expect(sessionTitle(page, en.study.sets.due)).toBeVisible();
  await rateBoth(first.map((w) => w.target));

  const end = sessionEnd(page, en.study.sets.due);

  await expect(end).toContainText(t("study.end.studied", { n: 2 }));
  await end.getByRole("button", { name: en.study.end.more }).click();

  // The phrase's session was kept: the next cards are the older misses.
  await expect(
    page.getByRole("img", { name: t("study.countAria", { n: 1, total: 2 }) }),
  ).toBeVisible();
  await rateBoth(next.map((w) => w.target));
  await expect(sessionEnd(page, en.study.sets.due)).toContainText(
    t("study.end.studied", { n: 2 }),
  );
});

test("DECK's arrows skip empty decks, and TROUBLE WORDS deals the Wordbook's trouble words as flashcards", async ({
  page,
  signedIn,
}) => {
  await openStudy(page);
  // A new account has only NEW WORDS: ▸ goes round to it again.
  await expect(option(page, deck)).toContainText(en.study.sets.new);
  await stepOnce(page, deck);
  await expect(option(page, deck)).toContainText(en.study.sets.new);

  const missed = WORDS[0];

  await seedTroubleAndLearning(
    signedIn.id,
    missed,
    WORDS.slice(1, 1 + PRACTICE_MIN_MISSED),
  );
  await openStudy(page);
  await stepTo(page, deck, en.study.sets.trouble);
  await expect(option(page, deck)).toContainText(en.study.board.lines.trouble);
  await startStudy(page, 1).click();
  await expect(sessionTitle(page, en.study.sets.trouble)).toBeVisible();
  await flipAndRate(page, missed.target, "3");
  await expect(sessionEnd(page, en.study.sets.trouble)).toContainText(
    t("study.end.studied", { n: 1 }),
  );
});

test("a LEARNING deck studied as Word Strike plays its practice duel on its LEARNING items", async ({
  page,
  signedIn,
}) => {
  const learnt = WORDS.slice(1, 1 + PRACTICE_MIN_MISSED);

  await seedTroubleAndLearning(signedIn.id, WORDS[0], learnt);
  await openDue(page);
  await stepTo(page, deck, en.study.sets.learning);
  await stepTo(page, type, "WORD STRIKE");
  await startStudy(page, learnt.length).click();
  await expect(page).toHaveURL("/arcade/word-strike");
  await page.getByRole("button", { name: en.start }).click();
  await expect(page.getByText(en.practice.tag)).toBeVisible();
  await fastForwardTo(page, prompt(page));
  expect(learnt.flatMap((w) => w.base)).toContain(
    await prompt(page).innerText(),
  );
});

/** `met` right once yesterday: NEW, so JUST MET; `solid` right on spaced days over two months: SOLID. */
async function seedJustMetAndSolid(
  userId: string,
  met: typeof WORDS,
  solid: typeof WORDS,
) {
  await seedHistory(userId, [
    { daysAgo: 1, rounds: met.map((w) => right(w)) },
    ...[60, 50, 30, 2].map((daysAgo) => ({
      daysAgo,
      rounds: solid.map((w) => right(w)),
    })),
  ]);
}

test("JUST MET deals the Wordbook's NEW items as flashcards", async ({
  page,
  signedIn,
}) => {
  const met = WORDS.slice(0, 1);

  await seedJustMetAndSolid(
    signedIn.id,
    met,
    WORDS.slice(1, 1 + PRACTICE_MIN_MISSED),
  );
  await openStudy(page);
  await stepTo(page, deck, en.study.sets.justMet);
  await startStudy(page, 1).click();
  await expect(sessionTitle(page, en.study.sets.justMet)).toBeVisible();
  await flipAndRate(page, met[0].target, "3");
  await expect(sessionEnd(page, en.study.sets.justMet)).toContainText(
    t("study.end.studied", { n: 1 }),
  );
});

test("a SOLID deck studied as Word Strike plays its practice duel on its SOLID items", async ({
  page,
  signedIn,
}) => {
  const known = WORDS.slice(1, 1 + PRACTICE_MIN_MISSED);

  await seedJustMetAndSolid(signedIn.id, WORDS.slice(0, 1), known);
  await openDue(page);
  await stepTo(page, deck, en.study.sets.solid);
  await stepTo(page, type, "WORD STRIKE");
  await startStudy(page, known.length).click();
  await expect(page).toHaveURL("/arcade/word-strike");
  await page.getByRole("button", { name: en.start }).click();
  await expect(page.getByText(en.practice.tag)).toBeVisible();
  await fastForwardTo(page, prompt(page));
  expect(known.flatMap((w) => w.base)).toContain(
    await prompt(page).innerText(),
  );
});

test("TYPE's arrows skip the drills a deck has too few words for", async ({
  page,
  signedIn,
}) => {
  const missed = WORDS.slice(0, PRACTICE_MIN_MISSED - 1);

  await seedHistory(signedIn.id, [
    { daysAgo: 1, rounds: missed.map((w) => wrong(w)) },
  ]);
  await openDue(page);
  await expect(option(page, deck)).toContainText(en.study.sets.due);
  await stepOnce(page, type);
  await expect(option(page, type)).toContainText("FLASHCARDS");
  await expect(startStudy(page, missed.length)).toBeVisible();
});

test("the Wordbook's PRACTISE opens study mode on DUE and BOTH, and a drill plays in the way it counted", async ({
  page,
  signedIn,
}) => {
  const missed = WORDS.slice(0, PRACTICE_MIN_MISSED);

  await seedHistory(signedIn.id, [
    { daysAgo: 1, rounds: missed.map((w) => wrong(w)) },
  ]);
  await openWordbook(page);
  await practise(page).click();
  await expect(page).toHaveURL("/study/session?deck=due");

  const deckRow = option(page, deck);

  await expectHydrated(deckRow.getByRole("button").first());
  await expect(deckRow).toContainText(en.study.sets.due);
  // Every card due either way, as PRACTISE counts them (#1329).
  await expect(option(page, direction)).toContainText(en.study.board.both);
  await stepTo(page, type, "MULTIPLE CHOICE");
  // A drill has no BOTH: English → target, the way PRACTISE counted, not
  // study mode's first way.
  await expect(option(page, direction)).toContainText(TO_TARGET);
  await startStudy(page, missed.length).click();
  await expect(page).toHaveURL("/arcade/multiple-choice");
});

test("a word drill counts and deals a deck's words, not its phrases, and a deck of phrases offers none (#1394)", async ({
  page,
  signedIn,
}) => {
  const words = WORDS.slice(0, 10);
  const phrases = PHRASES.slice(0, PRACTICE_MIN_MISSED);

  await seedHistory(signedIn.id, [
    { daysAgo: 1, rounds: [...phrases, ...words].map((x) => wrong(x)) },
  ]);
  await openDue(page);
  await expect(option(page, size)).toContainText(
    `/ ${String(words.length + phrases.length)}`,
  );
  await stepTo(page, type, "WORD STRIKE");
  await expect(option(page, size)).toContainText(`/ ${String(words.length)}`);

  await startStudy(page, words.length).click();
  await expect(page).toHaveURL("/arcade/word-strike");

  // Phrases only, as a game over's STUDY MISSED links them: ▸ finds no drill.
  await openStudy(
    page,
    `/study/session?missed=${phrases.map((p) => p.id).join(",")}&from=red-pen`,
  );
  await expect(option(page, type)).toContainText("FLASHCARDS");
  await stepOnce(page, type);
  await expect(option(page, type)).toContainText("FLASHCARDS");
});

/** PACK's gap sentences still asked, and its words with and without one. */
const asked = gaps.filter((g) => !("retired" in g && g.retired));
const withGap = WORDS.filter((w) => asked.some((g) => g.tests === w.id));
const withoutGap = WORDS.filter((w) => !withGap.includes(w));

test("PRACTISE opens on BOTH when most misses are Gap Guard's (#1394)", async ({
  page,
  signedIn,
}) => {
  const gapMissed = withGap.slice(0, PRACTICE_MIN_MISSED);
  const typed = withoutGap.slice(0, 2);

  await seedHistory(signedIn.id, [
    {
      daysAgo: 1,
      minigameId: "gap-guard",
      rounds: gapMissed.map((w) => ({
        ...rightGap(w.id),
        outcome: "wrong" as const,
      })),
    },
    { daysAgo: 1, rounds: typed.map((w) => wrong(w)) },
  ]);
  await openWordbook(page);
  await practise(page).click();
  await expect(page).toHaveURL("/study/session?deck=due");
  await expect(option(page, direction)).toContainText(en.study.board.both);
});

test("a DUE deck studied as Gap Guard deals only its words with a gap sentence, and BACK comes back to study mode", async ({
  page,
  signedIn,
}) => {
  const sentenced = withGap.slice(0, PRACTICE_MIN_MISSED);
  const missed = [...sentenced, ...withoutGap.slice(0, 3)];

  await seedHistory(signedIn.id, [
    { daysAgo: 1, rounds: missed.map((w) => wrong(w)) },
  ]);
  await openDue(page);
  await expect(startStudy(page, missed.length)).toBeVisible();
  await stepTo(page, type, "GAP GUARD");

  // SIZE counts the deck's words with a sentence, not all its due words.
  await expect(option(page, size).getByRole("slider")).toHaveAttribute(
    "aria-valuetext",
    t("study.count", { n: sentenced.length, total: sentenced.length }),
  );
  await startStudy(page, sentenced.length).click();
  await expect(page).toHaveURL("/arcade/gap-guard");
  await page.getByRole("button", { name: en.start }).click();
  await expect(page.getByText(en.practice.tag)).toBeVisible();

  // The round shows one of the dealt words' gap sentences, by its translation.
  const dealt = asked.filter((g) => sentenced.some((w) => w.id === g.tests));
  const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

  await fastForwardTo(
    page,
    page
      .getByRole("main")
      .getByText(
        new RegExp(`^(${dealt.map((g) => escape(g.translation)).join("|")})$`),
      )
      .first(),
  );

  await page
    .getByRole("button", { name: en.nav.backAria, exact: true })
    .click();
  await expect(page).toHaveURL("/study/session");
  await expect(startStudy(page, sentenced.length)).toBeVisible();
});

test("TYPE skips a sentence drill a deck has too few words with a sentence for", async ({
  page,
  signedIn,
}) => {
  const sentenced = withGap.slice(0, PRACTICE_MIN_MISSED - 1);
  const missed = [...sentenced, ...withoutGap.slice(0, 4)];

  await seedHistory(signedIn.id, [
    { daysAgo: 1, rounds: missed.map((w) => wrong(w)) },
  ]);
  await openDue(page);
  await stepTo(page, type, "MATCHING PAIRS");
  await stepOnce(page, type);
  await expect(option(page, type)).not.toContainText("GAP GUARD");
});

test("BOTH is Flashcards only: a drill puts DIRECTION back on its last single way, and ▸ skips BOTH under one", async ({
  page,
  signedIn,
}) => {
  const missed = WORDS.slice(0, PRACTICE_MIN_MISSED);

  await seedHistory(signedIn.id, [
    { daysAgo: 1, rounds: missed.map((w) => wrong(w)) },
  ]);
  await openDue(page);
  await stepTo(page, direction, en.study.board.both);
  await stepTo(page, type, "WORD STRIKE");
  await expect(option(page, direction)).toContainText(TO_TARGET);
  // From English → target, ▸ goes past BOTH round to target → English.
  await stepOnce(page, direction);
  await expect(option(page, direction)).toContainText(TO_BASE);
});

test("a BOTH session asks each card in the way it's due, and empties DUE both ways", async ({
  page,
  signedIn,
}) => {
  const [toTarget, toBase] = [WORDS[3], WORDS[4]];

  await seedHistory(signedIn.id, [
    { daysAgo: 1, rounds: [wrong(toTarget)] },
    {
      daysAgo: 1,
      direction: "toBase",
      rounds: [{ ...wrong(toBase), promptKind: "toBase" }],
    },
  ]);
  await openStudy(page);
  await stepTo(page, direction, en.study.board.both);
  await expect(option(page, deck)).toContainText(en.study.sets.due);
  await startStudy(page, 2).click();
  await expect(sessionTitle(page, en.study.sets.due)).toBeVisible();

  // Each card's front in the way it is due: the word due target → English,
  // the meaning due English → target.
  const fronts = [
    t("study.flipAria", { prompt: toBase.target }),
    t("study.flipAria", { prompt: toTarget.base[0] }),
  ];
  const flip = page.getByRole("button", {
    name: new RegExp(`^(${fronts.map(escapeRegExp).join("|")})$`),
  });
  const seen = [];

  for (const card of [1, 2]) {
    await expect(
      page.getByRole("img", {
        name: t("study.countAria", { n: card, total: 2 }),
      }),
    ).toBeVisible();
    seen.push(await flip.getAttribute("aria-label"));
    await page.keyboard.press("Space");
    await expect(page.getByText(en.study.answer)).toBeVisible();
    await page.keyboard.press("3");
  }

  expect(seen.toSorted()).toEqual(fronts.toSorted());

  const end = sessionEnd(page, en.study.sets.due);

  await expect(end).toContainText(t("study.end.studied", { n: 2 }));
  await end.getByRole("button", { name: en.study.end.back }).click();
  await expect(page.getByText(en.study.board.nothing)).toBeVisible();
});

test("stepping DECK and TYPE on a 320px phone moves no row and no ▸", async ({
  page,
  signedIn,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await seedHistory(signedIn.id, [
    {
      daysAgo: 1,
      rounds: WORDS.slice(0, PRACTICE_MIN_MISSED).map((w) => wrong(w)),
    },
  ]);
  await openStudy(page);

  for (const label of [deck, type]) {
    const next = option(page, label).getByRole("button", {
      name: t("study.board.next", { option: label }),
    });
    // ▸'s place on the board: a click may scroll the page, under START.
    const place = async () => {
      const [at, board] = await Promise.all([
        next.boundingBox(),
        studyBoard(page).boundingBox(),
      ]);

      return at && board && { ...at, x: at.x - board.x, y: at.y - board.y };
    };
    const first = await place();

    // Round every value the row can take (LAST GAME, SENTENCE BUILDING…).
    for (let i = 0; i < 7; i++) {
      await next.click();
      expect(await place()).toEqual(first);
    }
  }
});

test("SIZE's slider deals fewer cards", async ({ page, signedIn }) => {
  const missed = WORDS.slice(0, PRACTICE_MIN_MISSED);

  await seedHistory(signedIn.id, [
    { daysAgo: 1, rounds: missed.map((w) => wrong(w)) },
  ]);
  await openDue(page);

  const slider = option(page, size).getByRole("slider");

  await slider.focus();
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowLeft");
  await expect(slider).toHaveAttribute(
    "aria-valuetext",
    t("study.count", { n: 3, total: missed.length }),
  );
  await startStudy(page, 3).click();
  await expect(
    page.getByRole("img", { name: t("study.countAria", { n: 1, total: 3 }) }),
  ).toBeVisible();
});

test("Enter on SIZE starts nothing while the deck is empty", async ({
  page,
  signedIn,
}) => {
  // Due English → target only: DUE is empty once DIRECTION is the other way.
  await seedHistory(signedIn.id, [{ daysAgo: 1, rounds: [wrong(WORDS[0])] }]);
  await openStudy(page);
  await expect(option(page, direction)).toContainText(TO_TARGET);
  await stepOnce(page, direction);
  await expect(option(page, direction)).toContainText(en.study.board.both);
  await stepOnce(page, direction);
  await expect(option(page, direction)).toContainText(TO_BASE);
  await expect(option(page, deck)).toContainText(en.study.sets.due);
  await expect(page.getByText(en.study.board.nothing)).toBeVisible();
  await option(page, size).getByRole("slider").focus();
  await page.keyboard.press("Enter");
  // Nothing is dealt, so no deal fails.
  await page.waitForLoadState("networkidle");
  await expect(page.getByText(en.study.loadFailed)).toHaveCount(0);
  await expect(page.getByText(en.study.board.nothing)).toBeVisible();
});

test("the board works by keyboard alone: ↑/↓ move the cursor, ←/→ change the value, Enter starts", async ({
  page,
  signedIn,
}) => {
  await seedHistory(signedIn.id, [
    { daysAgo: 1, rounds: [wrong(WORDS[0]), wrong(WORDS[1])] },
  ]);
  await openStudy(page);
  await expect(option(page, deck)).toContainText(en.study.sets.due);
  // The deck's count is in, so ← on SIZE has something to step: pressed
  // before it, the key changes nothing and SIZE then shows all of them.
  await expect(option(page, size).getByRole("slider")).toHaveAttribute(
    "aria-valuetext",
    t("study.count", { n: 2, total: 2 }),
  );
  // DECK, then TOPIC, whose ←/→ step its menu.
  await page.keyboard.press("ArrowDown");

  const topicMenu = option(page, topic).getByRole("combobox");

  await page.keyboard.press("ArrowRight");
  await expect(topicMenu).toHaveValue(TOPICS[0]);
  await page.keyboard.press("ArrowLeft");
  await expect(topicMenu).toHaveValue("all");
  // Then DIRECTION (past LEVEL, greyed off NEW WORDS), then SIZE.
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowLeft");
  await expect(option(page, size).getByRole("slider")).toHaveAttribute(
    "aria-valuetext",
    t("study.count", { n: 1, total: 2 }),
  );
  await page.keyboard.press("Enter");
  await expect(sessionTitle(page, en.study.sets.due)).toBeVisible();
  await expect(
    page.getByRole("img", { name: t("study.countAria", { n: 1, total: 1 }) }),
  ).toBeVisible();
});

test("TOPIC narrows DUE to its words and deals only them, is remembered, and ALL brings the whole deck back", async ({
  page,
  signedIn,
}) => {
  const food = WORDS.filter((w) => "topics" in w && w.topics?.includes("food"));
  const others = WORDS.filter(
    (w) => !("topics" in w && w.topics?.includes("food")),
  );
  const missed = [...food.slice(0, 2), ...others.slice(0, 3)];

  await seedHistory(signedIn.id, [
    { daysAgo: 1, rounds: missed.map((w) => wrong(w)) },
  ]);
  await openStudy(page);
  await expect(startStudy(page, 5)).toBeVisible();

  const topicMenu = option(page, topic).getByRole("combobox");

  await topicMenu.selectOption("food");
  await expect(option(page, deck)).toContainText(en.study.sets.due);
  await expect(startStudy(page, 2)).toBeVisible();
  // Remembered in this browser for the pack.
  await openStudy(page);
  await expect(topicMenu).toHaveValue("food");
  await startStudy(page, 2).click();
  await expect(sessionTitle(page, en.study.sets.due)).toBeVisible();
  await page.keyboard.press("Space");
  await expect(page.getByRole("main")).toContainText(
    new RegExp(
      food
        .slice(0, 2)
        .map((w) => escapeRegExp(w.target))
        .join("|"),
    ),
  );
  await openStudy(page);
  await topicMenu.selectOption("all");
  await expect(startStudy(page, 5)).toBeVisible();
});

test("the Wordbook's PRACTISE opens on DUE and TOPIC on ALL when the remembered topic has nothing due, and leaves it remembered (#1414)", async ({
  page,
  signedIn,
}) => {
  const other = WORDS.filter(
    (w) => !("topics" in w && w.topics?.includes("food")),
  )[0];

  await seedHistory(signedIn.id, [{ daysAgo: 1, rounds: [wrong(other)] }]);
  await openStudy(page);

  const topicMenu = option(page, topic).getByRole("combobox");

  await topicMenu.selectOption("food");
  await openWordbook(page);
  await practise(page).click();
  await expect(page).toHaveURL("/study/session?deck=due");
  await expect(option(page, deck)).toContainText(en.study.sets.due);
  await expect(topicMenu).toHaveValue("all");
  await expect(startStudy(page, 1)).toBeEnabled();
  // Without the link, the board is on the remembered topic again.
  await openStudy(page);
  await expect(topicMenu).toHaveValue("food");
});

test("a topic link with no new or due words in it opens DECK on a deck that has them", async ({
  page,
  signedIn,
}) => {
  // Every FOOD AND DRINK word answered right today: none new, none due.
  const food = WORDS.filter((w) => "topics" in w && w.topics?.includes("food"));

  await seedHistory(signedIn.id, [
    { daysAgo: 0, rounds: food.map((w) => right(w)) },
  ]);
  await openStudy(page, "/study/session?topic=food");
  await expect(option(page, topic).getByRole("combobox")).toHaveValue("food");
  await expect(option(page, deck)).toContainText(en.study.sets.justMet);
  await expect(page.getByRole("button", { name: /^STUDY \d+$/ })).toBeEnabled();
});

test("DECK opens on DUE in the way cards are due, and stepping DIRECTION leaves it there", async ({
  page,
  signedIn,
}) => {
  // Due English → target only; study mode remembers target → English.
  await seedHistory(signedIn.id, [
    { daysAgo: 1, rounds: [wrong(WORDS[0]), wrong(WORDS[1])] },
  ]);
  await openStudy(page);
  await expect(option(page, deck)).toContainText(en.study.sets.due);
  await expect(option(page, direction)).toContainText(TO_TARGET);
  await expect(startStudy(page, 2)).toBeVisible();

  await stepOnce(page, direction);
  await expect(option(page, direction)).toContainText(en.study.board.both);
  await expect(option(page, deck)).toContainText(en.study.sets.due);
  await stepOnce(page, direction);
  await expect(option(page, direction)).toContainText(TO_BASE);
  // Nothing is due this way, but DECK is only DECK's to change.
  await expect(option(page, deck)).toContainText(en.study.sets.due);
  await expect(page.getByText(en.study.board.nothing)).toBeVisible();
});

test("LAST GAME holds the words missed in the account's last game", async ({
  page,
  signedIn,
}) => {
  await seedHistory(signedIn.id, [
    { daysAgo: 2, rounds: [wrong(WORDS[0])] },
    {
      daysAgo: 1,
      rounds: [wrong(WORDS[1]), wrong(WORDS[2]), right(WORDS[3])],
    },
  ]);
  await openStudy(page);
  await stepTo(page, deck, en.study.sets.missed);
  // The line doesn't name the game: a Wordbies run is kept as Word Strike.
  await expect(option(page, deck)).toContainText(en.study.board.lines.missed);
  await startStudy(page, 2).click();
  await expect(sessionTitle(page, en.study.sets.missed)).toBeVisible();
});

test("the Anki export downloads every Wordbook item as an .apkg", async ({
  page,
  signedIn,
}) => {
  await seedHistory(signedIn.id, [
    { daysAgo: 1, rounds: [wrong(WORDS[0]), wrong(WORDS[1])] },
  ]);
  await page.goto("/study/session");

  const exportButton = page.getByRole("button", {
    name: en.study.ankiExport,
    exact: true,
  });

  await expectHydrated(exportButton);
  await expect(exportButton).not.toHaveAttribute("aria-disabled", "true");

  const download = page.waitForEvent("download");

  await exportButton.click();
  expect((await download).suggestedFilename()).toMatch(
    /-wordbook-\d{4}-\d{2}-\d{2}\.apkg$/,
  );
});

test("an account with no Wordbook items finds the Anki export disabled with the reason", async ({
  page,
}) => {
  await page.goto("/study/session");

  await expect(
    page.getByRole("button", { name: en.study.ankiExportNone }),
  ).toHaveAttribute("aria-disabled", "true");
});
