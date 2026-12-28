/**
 * Unit tests for the done lessons a browser keeps (#1299): the stored shape,
 * what a finished lesson adds, and what a topic tile reads from it.
 *
 *   pnpm test
 */
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  anyLessonDone,
  doneIn,
  heldKeys,
  joinLessons,
  lessonsDoneKey,
  lessonsDoneOf,
  lessonSquares,
  nextLesson,
  parseLessonsDone,
  withLessonDone,
  withoutLessons,
} from "./lessonsDone.ts";

describe("the stored done lessons", () => {
  it("read back what was stored: lesson numbers by topic", () => {
    assert.deepEqual(parseLessonsDone('{"food":[1,2,3],"home":[2]}'), {
      food: [1, 2, 3],
      home: [2],
    });
  });

  it("are none when nothing is stored, or it isn't JSON, or isn't an object", () => {
    for (const raw of [null, "", "not json", "null", "3", '"food"', "[1,2]"]) {
      assert.deepEqual(parseLessonsDone(raw), {}, String(raw));
    }
  });

  it("drop a topic that isn't one, and a topic whose value isn't a list", () => {
    assert.deepEqual(
      parseLessonsDone('{"cars":[1],"food":"1","home":{"0":1},"body":[4]}'),
      { body: [4] },
    );
  });

  it("drop what isn't a lesson number, and keep each number once, in order", () => {
    assert.deepEqual(
      parseLessonsDone('{"food":[3,"2",1,1.5,0,-1,null,3,1e99,2]}'),
      { food: [1, 2, 3] },
    );
  });
});

describe("the lessons a device sends an account", () => {
  it("are, in every pack, those with no name and then its own, and never another's", () => {
    const keys = heldKeys("a");
    const ofPack = (id: string) =>
      keys.filter((k) => k.packId === id).map((k) => k.key);

    assert.deepEqual(ofPack("ko-en"), [
      "word-duel:lessons:ko-en",
      "word-duel:lessons:ko-en:a",
    ]);
    assert.deepEqual(ofPack("en-ko"), [
      "word-duel:lessons:en-ko",
      "word-duel:lessons:en-ko:a",
    ]);
  });
});

describe("done lessons sent to the server", () => {
  it("are read as the stored ones are: an unknown topic and what isn't a list are dropped", () => {
    assert.deepEqual(
      lessonsDoneOf({ food: [2, 1], cars: [1], home: "1", body: { 0: 1 } }),
      { food: [1, 2] },
    );

    for (const sent of [undefined, null, 3, "food", [1, 2]]) {
      assert.deepEqual(lessonsDoneOf(sent), {});
    }
  });

  it("keep a number up to the most lessons a topic may have, and drop one past it", () => {
    assert.deepEqual(lessonsDoneOf({ food: [0, 1, 24, 25, 2 ** 40] }), {
      food: [1, 24],
    });
  });

  it("leave out a topic with none", () => {
    assert.deepEqual(lessonsDoneOf({ food: [], home: ["x"], body: [1] }), {
      body: [1],
    });
  });
});

describe("two sets of done lessons joined", () => {
  it("have every lesson of both, each once, in order", () => {
    assert.deepEqual(
      joinLessons({ food: [1, 4], home: [2] }, { food: [2, 4], travel: [1] }),
      { food: [1, 2, 4], home: [2], travel: [1] },
    );
  });

  it("are the other one when one has none", () => {
    assert.deepEqual(joinLessons({}, { food: [3] }), { food: [3] });
    assert.deepEqual(joinLessons({ food: [3] }, {}), { food: [3] });
    assert.deepEqual(joinLessons({}, {}), {});
  });
});

describe("done lessons with those sent taken off", () => {
  it("keep a lesson finished during the send", () => {
    assert.deepEqual(
      withoutLessons({ food: [1, 2, 3], home: [1] }, { food: [1, 2] }),
      { food: [3], home: [1] },
    );
  });

  it("are none once every one was sent, with no empty topic left", () => {
    assert.deepEqual(
      withoutLessons({ food: [1] }, { food: [1], home: [2] }),
      {},
    );
  });
});

describe("a finished lesson", () => {
  it("is added to its topic, in order", () => {
    assert.deepEqual(withLessonDone({}, "food", 1), { food: [1] });
    assert.deepEqual(withLessonDone({ food: [1, 4], home: [2] }, "food", 3), {
      food: [1, 3, 4],
      home: [2],
    });
  });

  it("finished again changes nothing", () => {
    const done = { food: [1, 2] };

    assert.deepEqual(withLessonDone(done, "food", 2), done);
  });

  it("survives a round trip through storage", () => {
    const done = withLessonDone(withLessonDone({}, "free-time", 2), "food", 1);

    assert.deepEqual(parseLessonsDone(JSON.stringify(done)), done);
  });
});

describe("a topic's next lesson", () => {
  it("is the first not done", () => {
    assert.equal(nextLesson(undefined, 17), 1);
    assert.equal(nextLesson([1, 2], 17), 3);
    assert.equal(nextLesson([1, 3], 17), 2);
    assert.equal(nextLesson([2, 3], 17), 1);
  });

  it("is the first again once every lesson is done", () => {
    assert.equal(nextLesson([1, 2, 3], 3), 1);
  });

  it("ignores stored numbers past the topic's lessons (its words changed)", () => {
    assert.equal(nextLesson([1, 2, 9], 3), 3);
    assert.equal(doneIn([1, 2, 9], 3), 2);
  });
});

describe("a topic tile's lesson squares", () => {
  it("are all faint but the first, gold, for a new player", () => {
    assert.deepEqual(lessonSquares(undefined, 4), [
      "next",
      "todo",
      "todo",
      "todo",
    ]);
    assert.equal(doneIn(undefined, 4), 0);
  });

  it("show done lessons teal and the next one gold", () => {
    assert.deepEqual(lessonSquares([1, 3], 5), [
      "done",
      "next",
      "done",
      "todo",
      "todo",
    ]);
    assert.equal(doneIn([1, 3], 5), 2);
  });

  it("are all teal, none gold, once every lesson is done", () => {
    assert.deepEqual(lessonSquares([1, 2, 3], 3), ["done", "done", "done"]);
    assert.equal(doneIn([1, 2, 3], 3), 3);
  });
});

describe("the storage key", () => {
  it("is one per pack with no name for a guest's lessons", () => {
    assert.equal(lessonsDoneKey("ko-en"), "word-duel:lessons:ko-en");
    assert.equal(lessonsDoneKey("ko-en", null), "word-duel:lessons:ko-en");
    assert.equal(lessonsDoneKey("ja-en"), "word-duel:lessons:ja-en");
  });

  it("names the account for one's own unsent lessons, so no other account reads them", () => {
    assert.equal(lessonsDoneKey("ko-en", "a1"), "word-duel:lessons:ko-en:a1");
    assert.equal(lessonsDoneKey("ko-en", "b2"), "word-duel:lessons:ko-en:b2");
  });
});

describe("whether any lesson is done", () => {
  it("is false with none kept, and with a topic kept empty", () => {
    assert.equal(anyLessonDone({}), false);
    assert.equal(anyLessonDone({ food: [] }), false);
  });

  it("is true once one lesson of any topic is done", () => {
    assert.equal(anyLessonDone({ food: [], travel: [2] }), true);
  });
});
