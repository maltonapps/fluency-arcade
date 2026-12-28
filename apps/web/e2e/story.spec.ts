import { PACK_COOKIE } from "@fluency-arcade/core/features/language/packCookie";
import { freeScenes } from "@fluency-arcade/core/features/story/sceneList";
import {
  sceneWordIds,
  youLines,
} from "@fluency-arcade/core/features/story/scenes";
import { en } from "@fluency-arcade/core/i18n/en";
import { loadScenes, loadWordNotes } from "@fluency-arcade/core/packs/index";
import scenesJson from "@fluency-arcade/core/packs/ko-en/scenes.json";
import { scenesSchema } from "@fluency-arcade/core/packs/schema";
import { expect } from "@playwright/test";

import { band, hearts } from "./fixtures/duel";
import { PACK, test } from "./fixtures/guest";
import { expectHydrated } from "./fixtures/hydration";
import { build } from "./fixtures/story";
import { t } from "./fixtures/text";

/** The story game is played in Korean, so the guest has picked it, with a Korean voice. */
test.use({ guestPack: "ko-en", voiceLang: "ko-KR" });

const scenes = scenesSchema.parse(scenesJson);
const [scene] = scenes;
const lines = youLines(scene);

test("A guest plays the first scene at Easy: a line right, a line wrong, then SCENE CLEARED with the line to review", async ({
  page,
}) => {
  // The hub's STORY card, once the browser's Korean voice is known.
  const story = page.getByRole("link", { name: new RegExp(en.nav.story) });

  await page.goto("/");
  await expectHydrated(story);
  await story.click();
  await expect(page).toHaveURL("/story");

  // The scene list, with the guest's notice.
  await expect(
    page.getByText(t("story.guestNotice", { n: freeScenes(scenes).length })),
  ).toBeVisible();
  await page.getByRole("link", { name: new RegExp(scene.name, "i") }).click();
  await expect(page).toHaveURL(`/story/${scene.id}`);

  // EASY is picked to start with.
  await expect(
    page.getByRole("radio", { name: en.story.difficulties.easy }),
  ).toBeChecked();
  await page.getByRole("link", { name: en.story.start }).click();
  await expect(page).toHaveURL(`/story/${scene.id}/play/easy`);

  // It counts down on its own: the first YOU line, built right.
  await build(page, lines, 0, "right");
  await expect(band(page, en.correct)).toBeVisible();

  // The second back to front: a heart breaks and the line is shown.
  await build(page, lines, 1, "reversed");
  await expect(band(page, en.wrong)).toBeVisible();
  await expect(hearts(page, 2)).toBeVisible();

  for (const i of lines.keys().drop(2)) {
    await build(page, lines, i, "right");
  }

  await expect(page.getByText(en.story.over.cleared)).toBeVisible();

  // The score keeps its zeros, as in play (#1393).
  const score = t("story.over.score", {
    difficulty: en.story.difficulties.easy,
  });

  await expect(page.getByText(score, { exact: true }).locator("..")).toHaveText(
    new RegExp(`${score}\\d{4}$`),
  );
  await expect(
    page.getByText(
      t("story.over.right", { n: lines.length - 1, total: lines.length }),
    ),
  ).toBeVisible();

  // TO REVIEW: the line missed, with the tiles as placed struck through.
  const review = page.getByRole("region", { name: en.story.over.toReview });

  await expect(review.getByRole("listitem")).toHaveCount(1);
  await expect(review).toContainText(lines[1].target);
  // Its number is the one shown in play: `build` waited for LINE 2 OF 4.
  await expect(
    review.getByText(t("story.over.line", { n: 2 }), { exact: true }),
  ).toBeVisible();
  // A guest has no NEXT SCENE, so PLAY AGAIN has the focus.
  await expect(
    page.getByRole("link", { name: en.story.over.nextScene }),
  ).toBeHidden();
  await expect(
    page.getByRole("button", { name: en.story.over.playAgain }),
  ).toBeFocused();
});

test("A guest's STUDY step is locked, and still opens the locked study board", async ({
  page,
}) => {
  await page.goto(`/story/${scene.id}`);

  const study = page.getByRole("link", {
    name: new RegExp(en.story.steps.study),
  });

  // The locked scenes' padlock in the arrow's place (#1339).
  await expect(
    study.getByRole("img", { name: en.story.lockedAria }),
  ).toBeVisible();
  await expect(
    study.getByRole("img", { name: en.story.opensStudy }),
  ).toHaveCount(0);

  await expectHydrated(study);
  await study.click();
  await expect(page).toHaveURL(`/study/session?scene=${scene.id}`);
  await expect(
    page.getByRole("heading", { name: en.study.guestTitle }),
  ).toBeVisible();
});

test("LISTEN says the scene's first line in the device's own Korean voice", async ({
  page,
}) => {
  await page.goto(`/story/${scene.id}/listen`);

  // The fake ko-KR voice is marked default, so only the pack's language is
  // set, no voice (#838, #926).
  await expect
    .poll(() =>
      page.evaluate(() =>
        "e2eVoices" in window && Array.isArray(window.e2eVoices)
          ? (window.e2eVoices as unknown[]).at(0)
          : null,
      ),
    )
    .toEqual({ lang: "ko", voice: null });
});

test("LISTEN's BREAKDOWN shows each line's parts and grammar, staying open from line to line with nothing moving", async ({
  page,
}) => {
  const [first, second] = scene.lines;
  const toggle = page.getByRole("button", { name: en.story.breakdown });

  await page.goto(`/story/${scene.id}/listen`);
  await expectHydrated(toggle);
  // The clock holds from here (well inside the gap before the next line),
  // so LISTEN stays on the line the test is on, still playing: BREAKDOWN
  // doesn't pause it.
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 200));
  await expect(
    page.getByText(t("story.lineOf", { n: 1, total: scene.lines.length })),
  ).toBeVisible();

  // Closed when LISTEN opens.
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(
    page.getByText(first.breakdown[0].base, { exact: true }),
  ).toBeHidden();

  const english = page.getByText(first.base, { exact: true });
  const replay = page.getByRole("button", { name: en.story.replay });
  const before = {
    english: await english.boundingBox(),
    replay: await replay.boundingBox(),
  };

  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");

  for (const part of first.breakdown) {
    await expect(page.getByText(part.base, { exact: true })).toBeVisible();
  }

  expect(await english.boundingBox()).toEqual(before.english);
  expect(await replay.boundingBox()).toEqual(before.replay);

  // Still open on the next line, showing its parts: 잔 with its counter
  // grammar point, 주세요 with its note.
  await page.getByRole("button", { name: en.story.next }).click();
  await expect(page.getByText(second.base, { exact: true })).toBeVisible();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await expect(page.getByText("counter for cups and glasses")).toBeVisible();

  for (const part of second.breakdown) {
    await expect(page.getByText(part.base, { exact: true })).toBeVisible();
  }

  expect(
    (await page.getByText(second.base, { exact: true }).boundingBox())?.y,
  ).toBe(before.english?.y);
  expect(await replay.boundingBox()).toEqual(before.replay);
});

test.describe("in Spanish", () => {
  test.use({ guestPack: PACK, voiceLang: "es-ES" });

  test("the hub's STORY card opens the same first scene", async ({ page }) => {
    const story = page.getByRole("link", { name: new RegExp(en.nav.story) });

    await page.goto("/");
    await expectHydrated(story);
    await story.click();
    await page.getByRole("link", { name: new RegExp(scene.name, "i") }).click();
    await expect(page).toHaveURL(`/story/${scene.id}`);
  });

  test("LISTEN's and WORDS' ticks stay with the course they were earned in, and a word's note is in the words font (#1393)", async ({
    page,
    context,
    baseURL,
  }) => {
    const step = (name: string) =>
      page
        .getByRole("navigation", { name: en.story.stepsLabel })
        .getByRole("link", { name: new RegExp(name) })
        .getByRole("img", { name: en.story.done });
    const listened = step(en.story.steps.listen);
    const read = step(en.story.steps.words);
    // WORDS' speaker buttons show once the page runs, when its step is marked.
    const speakers = page.getByRole("main").getByRole("button");
    const choose = (pack: string) =>
      context.addCookies([{ name: PACK_COOKIE, value: pack, url: baseURL }]);

    await page.goto(`/story/${scene.id}/listen`);
    await expectHydrated(page.getByRole("button", { name: en.story.next }));
    await page.goto(`/story/${scene.id}/words`);
    await expect(speakers.first()).toBeVisible();

    // A note reads in the font of the meaning above it.
    const notes = await loadWordNotes(PACK);
    const [spanish] = await loadScenes(PACK);
    const noted = sceneWordIds(spanish).find((id) => notes.has(id));
    const note = page.getByText(notes.get(noted ?? "") ?? "", { exact: true });

    await expect(note).toBeVisible();
    expect(
      await note.evaluate(
        (el) =>
          getComputedStyle(el).fontFamily ===
          getComputedStyle(el.previousElementSibling ?? document.body)
            .fontFamily,
      ),
    ).toBe(true);

    await page.goto(`/story/${scene.id}`);
    await expect(listened).toBeVisible();
    await expect(read).toBeVisible();

    // In French the café was never opened, until its WORDS is.
    await choose("fr-en");
    await page.goto(`/story/${scene.id}/words`);
    await expect(speakers.first()).toBeVisible();
    await page.goto(`/story/${scene.id}`);
    await expect(read).toBeVisible();
    await expect(listened).toHaveCount(0);

    // Back in Spanish, its own are still there.
    await choose(PACK);
    await page.goto(`/story/${scene.id}`);
    await expect(listened).toBeVisible();
    await expect(read).toBeVisible();
  });
});
