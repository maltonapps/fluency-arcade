import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { getPackShell } from "../../packs/index.ts";
import { trainingSetName } from "./trainingSetName.ts";

describe("trainingSetName", () => {
  const pack = getPackShell("ko-en");
  const name = (reason: Parameters<typeof trainingSetName>[0]) =>
    trainingSetName(reason, pack, (key, values) =>
      [key, ...Object.values(values ?? {})].join(" "),
    );

  it("names DUE, TROUBLE WORDS and NEW WORDS as study mode does", () => {
    assert.equal(name({ kind: "due" }), "study.sets.due");
    assert.equal(name({ kind: "trouble" }), "study.sets.trouble");
    assert.equal(name({ kind: "new" }), "study.sets.new");
  });

  it("names a topic by its own name", () => {
    assert.equal(
      name({ kind: "topic", topic: "shopping" }),
      "topics.names.shopping",
    );
  });

  it("names a way of answering in capitals", () => {
    assert.equal(
      name({ kind: "way", way: "toTarget" }),
      "PRACTICE.DIRECTIONWAY ENGLISH KOREAN",
    );
    assert.equal(
      name({ kind: "way", way: "typing" }),
      "WORDBOOK.FOCUS.WAYS.TYPING",
    );
  });
});
