/**
 * Unit tests for how the app draws a Wordbies run: the walk's steps, how high a word tag sits in a scene the keyboard has made
 * short, room for a tag's answer line (#685), every pack's words whole on a tag (#1417), and the app going to the background pausing the run.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { maskedAnswer } from "@fluency-arcade/core/features/wordbies/wordbiesHints";
import { buildRound } from "@fluency-arcade/core/game/minigames/word-strike/wordStrikeRounds";
import type { LangText } from "@fluency-arcade/core/game/types";
import { graphemes } from "@fluency-arcade/core/lib/graphemes";
import {
  askableWords,
  listPacks,
  loadPack,
} from "@fluency-arcade/core/packs/index";

import { ems } from "../../lib/ems.ts";
import { ART } from "../../lib/pixelSteps.ts";
import {
  hintFont,
  hintWidth,
  PHONE_LOOK,
  runPauseAction,
  tagBottom,
  walkSteps,
  wholeWordFont,
  wideLook,
} from "./wordbiesLayout.ts";

const {
  ground: GROUND,
  tag: TAG,
  tagBase: TAG_BASE,
  tagLift: TAG_LIFT,
} = PHONE_LOOK;
const { hint: HINT } = TAG;

describe("walkSteps", () => {
  it("takes one step a walk frame", () => {
    assert.equal(walkSteps(14_000), 88);
    assert.equal(walkSteps(6_000), 38);
  });
});

describe("tagBottom", () => {
  const tall = 400;

  it("sits just above its Wordbie at level 0", () => {
    assert.equal(tagBottom(0, tall, PHONE_LOOK), TAG_BASE);
    assert.equal(TAG_BASE, 40 * ART + 6);
  });

  it("steps a tag height higher each level while the scene has room", () => {
    assert.equal(tagBottom(2, tall, PHONE_LOOK), TAG_BASE + 2 * TAG_LIFT);
  });

  it("steps a level down over its Wordbie when the keyboard has left no room above, so close neighbours' tags don't cover each other", () => {
    const short = TAG_BASE + TAG_LIFT;

    assert.equal(
      tagBottom(0, short, PHONE_LOOK) - tagBottom(1, short, PHONE_LOOK),
      TAG_LIFT,
    );
  });

  it("keeps the top level's tag inside the scene when it steps down", () => {
    const top = tagBottom(2, TAG_BASE, PHONE_LOOK);

    assert.ok(top < TAG_BASE);
    assert.ok(GROUND + top >= 0);
  });

  it("brings a level 0 tag down over its Wordbie in a scene too short for it above (320 x 568, keyboard up)", () => {
    const short = GROUND + TAG_BASE;
    const bottom = tagBottom(0, short, PHONE_LOOK);

    // The tag and its 4-point shadow (TAG_LIFT is its height and a 6 gap) end inside the scene's top.
    assert.ok(GROUND + bottom + TAG_LIFT - 2 <= short);
    assert.ok(GROUND + bottom >= 0);
  });
});

describe("a tag with its answer line", () => {
  // A one-line prompt over its answer line, edges and all.
  const height =
    TAG.font * 1.15 + HINT.lineHeight + 2 * TAG.padY + 2 * TAG.edge;

  it("fits under the tag a level above", () => {
    assert.ok(TAG_BASE + height < tagBottom(1, 400, PHONE_LOOK));
    assert.ok(
      tagBottom(1, 400, PHONE_LOOK) + height < tagBottom(2, 400, PHONE_LOOK),
    );
  });

  // The longest answers in the packs, by width.
  const long = [
    "le petit-déjeuner",
    "el fin de semana",
    "dowiadywać się",
    "모자 (머리에 쓰는 것)",
    "おやすみなさい",
    "公共汽车",
  ];
  // The tag's room inside its padding and edges.
  const room = TAG.maxWidth - 2 * (TAG.padX + TAG.edge);

  it("fits the longest masked answers on one line inside the tag, still readable", () => {
    for (const answer of long) {
      for (const shown of [1, 4, 99]) {
        const masked = maskedAnswer(answer, shown);
        const font = hintFont(masked, TAG);

        assert.ok(hintWidth(masked, font, TAG) <= room, masked);
        assert.ok(font >= TAG.least, masked);
      }
    }
  });

  it("keeps a short answer at the full size", () => {
    assert.equal(hintFont(maskedAnswer("서다", 1), TAG), HINT.font);
  });

  it("is never bigger than the full size", () => {
    assert.ok(hintFont("_", TAG) <= HINT.font);
  });
});

describe("a tag's words", () => {
  // The tag's room inside its padding and edges.
  const room = TAG.maxWidth - 2 * (TAG.padX + TAG.edge);
  /** How wide `text` draws at `font`, estimated. */
  const drawn = (text: string, font: number) =>
    graphemes(text).reduce((w, g) => w + ems(g) * font, 0);
  /** The parts of `text` that read as one word: Japanese and Chinese wrap between any two characters, and a hyphen ends a line. */
  const words = (text: string) =>
    text
      .replaceAll(
        /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/gu,
        " ",
      )
      .replaceAll("-", "- ")
      .split(" ");

  /** Every text a tag shows in every course, both directions: each prompt and each answer. */
  async function tagTexts(): Promise<LangText[]> {
    const packs = await Promise.all(listPacks().map(({ id }) => loadPack(id)));

    return packs.flatMap((pack) =>
      (["toTarget", "toBase"] as const).flatMap((direction) =>
        askableWords(pack).flatMap((word) => {
          const { prompt, reveal } = buildRound(
            pack,
            { direction, difficulty: "normal" },
            word,
          );

          return [prompt, reveal];
        }),
      ),
    );
  }

  it("stay whole in every pack and both directions, and keep their size when they fit at it", async () => {
    const lines = (await tagTexts()).flatMap(({ text, reading }) => [
      { text, most: TAG.font },
      ...(reading ? [{ text: reading, most: TAG.readingFont }] : []),
    ]);

    assert.ok(lines.length > 1000);

    for (const { text, most } of lines) {
      const font = wholeWordFont(text, most, TAG);
      const widest = (size: number) =>
        Math.max(...words(text).map((word) => drawn(word, size)));

      assert.ok(widest(font) <= room, `${text} at ${font}`);
      assert.ok(font >= TAG.least, text);
      // Just small enough: a size up doesn't fit, unless it is already full size.
      assert.ok(font === most || widest(font + 1) > room, `${text}: ${font}`);
    }
  });

  it("shrink to the longest word, not the whole text", () => {
    assert.equal(wholeWordFont("das Vorstellungsgespräch", TAG.font, TAG), 8);
    assert.equal(wholeWordFont("to go out for a long walk", TAG.font, TAG), 15);
  });

  it("keep their size when they can wrap after a hyphen or between Japanese or Chinese characters", () => {
    assert.equal(wholeWordFont("le petit-déjeuner", TAG.font, TAG), 15);
    assert.equal(wholeWordFont("ショッピングモール", TAG.font, TAG), 15);
  });
});

describe("wideLook", () => {
  const laptop = { width: 1180, height: 440 };

  it("has the website's sizes on a desktop and a tablet, at the window's step", () => {
    const desktop = wideLook(1.2, 1280, laptop);

    assert.equal(desktop.art, 4);
    assert.equal(desktop.stop, 144);
    assert.equal(desktop.tag.maxWidth, 300);

    const tablet = wideLook(1, 1024, { width: 976, height: 300 });

    assert.equal(tablet.art, 3);
    assert.equal(tablet.stop, 106);
    assert.equal(tablet.tag.maxWidth, 174);
  });

  it("grows its art by whole pixels to fill a tall scene, as far as 240 of them fit across", () => {
    assert.equal(wideLook(1.65, 1920, { width: 1846, height: 780 }).art, 6);
    assert.equal(wideLook(1.15, 768, { width: 714, height: 800 }).art, 3);
  });

  it("keeps type at 11 or more, however long the word", () => {
    const { tag } = wideLook(1, 1024, laptop);

    assert.equal(wholeWordFont("Geschwindigkeitsbegrenzung", 19, tag), 11);
    assert.equal(hintFont("_".repeat(40), tag), 11);
  });
});

describe("runPauseAction", () => {
  it("pauses the run when the app leaves the screen", () => {
    assert.deepEqual(runPauseAction("background", 5), {
      type: "pause",
      at: 5,
    });
    assert.deepEqual(runPauseAction("inactive", 5), { type: "pause", at: 5 });
  });

  it("resumes it when the app is back", () => {
    assert.deepEqual(runPauseAction("active", 9), { type: "resume", at: 9 });
  });
});
