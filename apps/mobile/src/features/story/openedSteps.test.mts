import assert from "node:assert/strict";
import { test } from "node:test";

import { isOpened, withOpened } from "./openedSteps.ts";

test("a scene's step opened in one course is ticked there and not in another", () => {
  const opened = withOpened([], "es-en", "cafe", "words");

  assert.equal(isOpened(opened, "es-en", "cafe", "words"), true);
  assert.equal(isOpened(opened, "fr-en", "cafe", "words"), false);
  assert.equal(isOpened(opened, "es-en", "cafe", "listen"), false);
});

test("opening a step in a second course keeps the first course's", () => {
  const opened = withOpened(
    withOpened([], "es-en", "cafe", "listen"),
    "fr-en",
    "cafe",
    "words",
  );

  assert.equal(isOpened(opened, "es-en", "cafe", "listen"), true);
  assert.equal(isOpened(opened, "fr-en", "cafe", "words"), true);
  assert.equal(isOpened(opened, "fr-en", "cafe", "listen"), false);
});

test("opening a step again changes nothing, so no screen renders again", () => {
  const opened = withOpened([], "es-en", "cafe", "words");

  assert.equal(withOpened(opened, "es-en", "cafe", "words"), opened);
});
