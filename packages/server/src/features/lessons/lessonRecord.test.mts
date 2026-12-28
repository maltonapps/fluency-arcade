/**
 * Unit test for a word lesson's duel record against the server's schema
 * (#1299): a finished drill is a duel the server takes, at the limits too.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { HISTORY_LIMITS } from "@fluency-arcade/core/config/game";
import { duelSchema } from "@fluency-arcade/core/features/duel/duelSchema";
import {
  FIRST_STEP,
  type LessonState,
  wordLesson,
} from "@fluency-arcade/core/features/lessons/lessonDrill";
import { lessonRecordOf } from "@fluency-arcade/core/features/lessons/lessonRecord";
import { topicLessons } from "@fluency-arcade/core/features/lessons/topicLessons";
import { loadPack } from "@fluency-arcade/core/packs/index";

import { namesPrompt, packPrompts } from "../../server/roundPrompt.ts";

const pack = await loadPack("ko-en");
const [words] = topicLessons(pack, "food");
const ID = "3b241101-e2bb-4255-8caf-4136c566a962";

/** FOOD AND DRINK's first lesson, every round missed once, each pick `answerMs` after its round showed. */
function played(answerMs: number): LessonState {
  let at = 0;
  let state = wordLesson(words, FIRST_STEP, { type: "start", seed: "s", at });

  while (state.step === "drill") {
    const round = state.rounds[state.round];
    const wrong = round.options.find((o) => o !== round.word);

    assert.ok(wrong);
    at += answerMs;
    state = wordLesson(words, state, {
      type: "pick",
      wordId: (round.again == null ? wrong : round.word).id,
      at,
    });
    state = wordLesson(words, state, { type: "next", at });
  }

  return state;
}

describe("a word lesson's duel record", () => {
  it("passes the server's schema, with every round a word of the pack asked as itself", () => {
    const record = lessonRecordOf(ID, pack.meta.id, played(700));
    const parsed = duelSchema.safeParse(record);

    assert.ok(parsed.success, JSON.stringify(parsed.error?.issues));
    assert.equal(parsed.data.rounds.length, 20);

    for (const round of parsed.data.rounds) {
      assert.ok(namesPrompt(packPrompts(pack), round));
    }
  });

  it("still passes when a round was left open past the longest answer and the longest duel the server takes", () => {
    for (const answerMs of [
      HISTORY_LIMITS.maxAnswerMs + 1,
      HISTORY_LIMITS.maxDurationMs + 1,
    ]) {
      const record = lessonRecordOf(ID, pack.meta.id, played(answerMs));

      assert.ok(duelSchema.safeParse(record).success, String(answerMs));
    }
  });
});
