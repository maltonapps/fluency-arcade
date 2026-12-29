import { en } from "@fluency-arcade/core/i18n/en";
import { withoutClarifier } from "@fluency-arcade/core/lib/matching";
import { askableWords } from "@fluency-arcade/core/packs/index";
import type { LanguagePack } from "@fluency-arcade/core/packs/types";
import { expect, type Locator, type Page } from "@playwright/test";

import { fastForwardTo } from "./duel";

/** Road signs' scene and answers (#1318), as the tests read them. */

/** The word on the sign passing by: the pack's language in the scene, outside the card that names it after the answer. */
const signWord = (page: Page, lang: string) =>
  page
    .getByRole("main")
    .locator(`xpath=.//span[@lang="${lang}"][not(ancestor::*[@role="status"])]`)
    .first();

/** The four answer buttons, blank or filled. */
export const answers = (page: Page) =>
  page
    .getByRole("group", { name: en.roadSigns.answersAria })
    .getByRole("button");

/** The first answer once the sign has gone and the meanings can be picked. */
export const liveAnswer = (page: Page) =>
  page
    .getByRole("group", { name: en.roadSigns.answersAria })
    .getByRole("button", { disabled: false })
    .first();

/** Moves the clock on in short steps until the next sign is up, and returns its word. */
export async function readSign(
  page: Page,
  pack: LanguagePack,
  sign: Locator = signWord(page, pack.meta.target.code),
) {
  let word = "";

  await expect(async () => {
    await page.clock.fastForward(200);
    word = (await sign.innerText({ timeout: 100 })).trim();
    expect(word).not.toBe("");
  }).toPass({ intervals: [0], timeout: 20_000 });

  return word;
}

/** A dealt sign: its word, and where its right answer sits among the four once they fill. */
export async function nextSign(page: Page, pack: LanguagePack, sign?: Locator) {
  const word = await readSign(page, pack, sign);

  await fastForwardTo(page, liveAnswer(page));

  const meanings = new Set(
    askableWords(pack)
      .filter((w) => withoutClarifier(w.target) === word)
      .flatMap((w) => w.base),
  );
  const options = (await answers(page).allInnerTexts()).map(
    (text) => text.trim().split("\n").at(-1) ?? "",
  );
  const right = options.findIndex((o) => meanings.has(o));

  expect(right, `no answer to ${word} in ${options.join(", ")}`).not.toBe(-1);

  return { word, options, right, wrong: right === 0 ? 1 : 0 };
}
