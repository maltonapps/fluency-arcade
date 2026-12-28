import assert from "node:assert/strict";
import { test } from "node:test";

import { operatorFrom } from "./operator.ts";

const set = { OPERATOR_NAME: "Ada Example", OPERATOR_EMAIL: "ada@example.org" };

test("the operator is read from the env vars, in production too", () => {
  const operator = { name: "Ada Example", email: "ada@example.org" };

  assert.deepEqual(operatorFrom(set, false), operator);
  assert.deepEqual(operatorFrom(set, true), operator);
});

test("outside production, missing or blank values fall back to placeholders", () => {
  const placeholder = { name: "Site operator", email: "contact@example.com" };

  assert.deepEqual(operatorFrom({}, false), placeholder);
  assert.deepEqual(
    operatorFrom({ OPERATOR_NAME: "", OPERATOR_EMAIL: "  " }, false),
    placeholder,
  );
});

test("a production build without either var fails, naming what is missing", () => {
  assert.throws(
    () => operatorFrom({}, true),
    /OPERATOR_NAME and OPERATOR_EMAIL/,
  );
  assert.throws(
    () => operatorFrom({ ...set, OPERATOR_NAME: " " }, true),
    /missing OPERATOR_NAME\./,
  );
  assert.throws(
    () => operatorFrom({ ...set, OPERATOR_EMAIL: undefined }, true),
    /missing OPERATOR_EMAIL\./,
  );
});
